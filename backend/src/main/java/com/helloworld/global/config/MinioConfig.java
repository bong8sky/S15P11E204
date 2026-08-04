package com.helloworld.global.config;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.SetBucketPolicyArgs;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.util.StringUtils;

/**
 * MinIO 클라이언트 설정.
 *
 * <p>버킷 준비를 기동 시점에 하는 이유: 서버에 MinIO 컨테이너만 떠 있고 버킷은 없다.
 * 사람이 콘솔에서 만들어야 한다면 "내 로컬만 안 돼요"가 반복되고, 배포 서버를 다시 만들 때도 잊는다.
 * 코드가 없으면 만들고 있으면 넘어가므로(멱등) 여러 번 떠도 문제없다.
 *
 * <p><b>실패해도 기동을 막지 않는다.</b> MinIO가 잠깐 안 떠 있다는 이유로 앱 전체가 죽으면
 * 로그인·피드 같은 무관한 기능까지 함께 멈춘다. 좋아요 SQS가 큐 없이 켜져서 운영을 크래시 루프에
 * 빠뜨린 사고와 같은 구조다 — 부가 기능의 초기화 실패는 그 기능만 실패해야 한다.
 * 업로드를 실제로 시도할 때 그때 오류가 난다.
 */
@Slf4j
@Configuration
public class MinioConfig {

    @Value("${app.minio.endpoint}")
    private String endpoint;

    @Value("${app.minio.access-key}")
    private String accessKey;

    @Value("${app.minio.secret-key}")
    private String secretKey;

    @Value("${app.minio.bucket}")
    private String bucket;

    /**
     * 아래 {@code minioClient()}가 만든 빈을 버킷 준비 단계에서 다시 꺼내기 위한 창구.
     *
     * <p>{@code ObjectProvider}인 이유: 클라이언트는 설정이 없으면 null이다(=NullBean).
     * 그냥 {@code MinioClient}로 주입받으면 그 순간 주입이 실패해 다시 기동이 막힌다.
     * {@code getIfAvailable()}은 없을 때 null을 돌려주므로 "없으면 넘어간다"를 쓸 수 있다.
     */
    private final ObjectProvider<MinioClient> clientProvider;

    public MinioConfig(ObjectProvider<MinioClient> clientProvider) {
        this.clientProvider = clientProvider;
    }

    /**
     * MinIO 클라이언트. <b>설정이 없거나 잘못되면 빈을 만들지 않고 null을 돌려준다.</b>
     *
     * <p>여기서 예외를 던지면 안 되는 이유 (2026-08-04 운영 장애로 확인):
     * 자격증명이 빈 값이면 {@code MinioClient.builder()}가
     * "AccessKey and SecretKey must not be empty"로 예외를 던진다. 그러면 이 빈을 주입받는
     * {@code FileService} 생성이 실패하고, 스프링 컨텍스트가 통째로 취소되어
     * <b>앱이 크래시 루프에 빠진다</b> — 파일 업로드와 무관한 로그인·피드·채팅까지 전부 멈춘다.
     * 실제로 환경변수를 잘못된 {@code .env}에 넣었다가 운영이 내려갔다.
     *
     * <p>null을 돌려주면 스프링은 NullBean으로 등록하고, {@code ObjectProvider}로 받는 쪽은
     * "없음"으로 처리할 수 있다. 팔로우·좋아요가 {@code SqsTemplate}에 쓰는 것과 같은 패턴이다.
     * <b>부가 기능의 설정 실패는 그 기능만 실패해야 한다.</b>
     */
    @Bean
    public MinioClient minioClient() {
        if (!StringUtils.hasText(accessKey) || !StringUtils.hasText(secretKey)) {
            log.warn("[minio] 자격증명(app.minio.access-key/secret-key)이 비어 있어 파일 업로드를 사용할 수 없습니다. "
                    + "앱은 정상 기동합니다. 배포라면 compose 프로젝트 디렉터리의 .env 를 확인하세요.");
            return null;
        }
        try {
            return MinioClient.builder()
                    .endpoint(endpoint)
                    .credentials(accessKey, secretKey)
                    .build();
        } catch (Exception e) {
            log.warn("[minio] 클라이언트 생성 실패 — 파일 업로드를 사용할 수 없습니다(앱은 정상 기동). endpoint={}",
                    endpoint, e);
            return null;
        }
    }

    /**
     * 버킷이 없으면 만들고, 읽기 전용 공개 정책을 적용한다.
     *
     * <p>공개 읽기로 두는 이유: 프로필 사진과 게시물 이미지는 SNS에서 공개 콘텐츠다.
     * 비공개로 두면 이미지를 볼 때마다 presigned URL을 발급해야 하고, 그 URL은 만료돼서
     * 캐시도 안 되고 이미 렌더된 화면이 깨진다. <b>쓰기는 여전히 자격증명이 필요하다</b> —
     * 업로드는 백엔드만 하고, 브라우저는 GET만 한다.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void ensureBucket() {
        MinioClient client = clientProvider.getIfAvailable();
        if (client == null) {
            return;   // 설정이 없어 클라이언트를 못 만든 경우. minioClient()에서 이미 경고를 남겼다.
        }
        try {
            boolean exists = client.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                client.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("[minio] 버킷을 생성했습니다: {}", bucket);
            }
            client.setBucketPolicy(SetBucketPolicyArgs.builder()
                    .bucket(bucket)
                    .config(publicReadPolicy(bucket))
                    .build());
            log.info("[minio] 버킷 준비 완료: {} (공개 읽기)", bucket);
        } catch (Exception e) {
            // 업로드 기능만 실패하고 나머지 기능은 정상 동작해야 한다.
            log.warn("[minio] 버킷 준비 실패 — 파일 업로드가 동작하지 않습니다. 설정을 확인하세요.", e);
        }
    }

    /** s3:GetObject만 익명 허용. 목록 조회(ListBucket)는 주지 않아 키를 모르면 뒤질 수 없다. */
    private String publicReadPolicy(String bucket) {
        return """
                {
                  "Version": "2012-10-17",
                  "Statement": [
                    {
                      "Effect": "Allow",
                      "Principal": {"AWS": ["*"]},
                      "Action": ["s3:GetObject"],
                      "Resource": ["arn:aws:s3:::%s/*"]
                    }
                  ]
                }
                """.formatted(bucket);
    }
}

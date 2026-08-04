package com.helloworld.global.config;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.SetBucketPolicyArgs;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;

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

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(endpoint)
                .credentials(accessKey, secretKey)
                .build();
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
        try {
            MinioClient client = minioClient();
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

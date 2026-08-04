package com.helloworld.global.exception;

import com.helloworld.global.common.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * 모든 예외를 잡아 ApiResponse 에러 포맷으로 변환하는 전역 핸들러.
 * 새로운 예외 유형이 필요하면 여기에 @ExceptionHandler를 추가한다.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /* 비즈니스 예외 */
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusinessException(BusinessException e) {
        ErrorCode ec = e.getErrorCode();
        log.warn("BusinessException: {} - {}", ec.getCode(), e.getMessage());
        return ResponseEntity
                .status(ec.getStatus())
                .body(ApiResponse.error(ec.getCode(), e.getMessage()));
    }

    /* @Valid 검증 실패 → 400 FAIL */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException e) {
        FieldError fieldError = e.getBindingResult().getFieldError();
        String message = fieldError != null ? fieldError.getDefaultMessage() : "잘못된 요청입니다.";
        return ResponseEntity
                .status(ErrorCode.COMMON_INVALID_PARAM.getStatus())
                .body(ApiResponse.fail(ErrorCode.COMMON_INVALID_PARAM.getCode(), message));
    }

    /* 쿼리/경로 파라미터 타입 변환 실패(예: ?cursor=abc, Long 자리에 숫자 아님) → 400 */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Void>> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        log.warn("파라미터 타입 불일치: {}={}", e.getName(), e.getValue());
        String message = "요청 파라미터 '" + e.getName() + "'의 형식이 올바르지 않습니다.";
        return ResponseEntity
                .status(ErrorCode.COMMON_INVALID_PARAM.getStatus())
                .body(ApiResponse.fail(ErrorCode.COMMON_INVALID_PARAM.getCode(), message));
    }

    /*
     * 업로드 크기 초과 → 400 FILE_TOO_LARGE
     *
     * 이 예외는 컨트롤러에 들어오기 전에 스프링이 던진다(multipart 파싱 단계).
     * 그래서 FileService의 크기 검사로는 잡히지 않고, 이 핸들러가 없으면 아래
     * handleUnexpected로 떨어져 "서버 내부 오류"(500)가 나간다 — 사용자는 자기 파일이
     * 큰 것인지 서버가 고장난 것인지 알 수 없다.
     */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleUploadSizeExceeded(MaxUploadSizeExceededException e) {
        ErrorCode ec = ErrorCode.FILE_TOO_LARGE;
        return ResponseEntity.status(ec.getStatus()).body(ApiResponse.fail(ec.getCode(), ec.getMessage()));
    }

    /* 그 외 예상치 못한 예외 → 500 ERROR */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpected(Exception e) {
        log.error("Unexpected exception", e);
        ErrorCode ec = ErrorCode.COMMON_SERVER_ERROR;
        return ResponseEntity
                .status(ec.getStatus())
                .body(ApiResponse.error(ec.getCode(), ec.getMessage()));
    }
}

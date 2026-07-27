package com.helloworld.global.exception;

import com.helloworld.global.common.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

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

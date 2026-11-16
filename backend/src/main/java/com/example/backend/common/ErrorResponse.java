package com.example.backend.common;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(String code, String message, String field) {
    public static ErrorResponse unauthenticated() {
        return new ErrorResponse("UNAUTHENTICATED", "Vui lòng đăng nhập.", null);
    }

    public static ErrorResponse forbidden() {
        return new ErrorResponse("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.", null);
    }
}

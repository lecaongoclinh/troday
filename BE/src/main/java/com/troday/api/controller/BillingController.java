package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.BillingService;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class BillingController {
    private final BillingService service;

    public BillingController(BillingService s) {
        service = s;
    }

    @GetMapping(value = "/houses/{houseId}/services", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> houseList(OperationContext r, @PathVariable("houseId") Long houseId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/services", "GET", service.houseList(r, houseId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/houses/{houseId}/services", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> houseCreate(
            OperationContext r, @PathVariable("houseId") Long houseId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/services", "POST", service.houseCreate(r, houseId, b));
    }

    @PatchMapping(
            value = "/houses/{houseId}/services/{houseServiceId}",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> houseUpdate(
            OperationContext r,
            @PathVariable("houseId") Long houseId,
            @PathVariable("houseServiceId") Long houseServiceId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/services/{houseServiceId}",
                "PATCH",
                service.houseUpdate(r, houseId, houseServiceId, b));
    }

    @PutMapping(
            value = "/rooms/{roomId}/service-settings/{houseServiceId}",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> roomSet(
            OperationContext r,
            @PathVariable("roomId") Long roomId,
            @PathVariable("houseServiceId") Long houseServiceId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/service-settings/{houseServiceId}",
                "PUT",
                service.roomSet(r, roomId, houseServiceId, b));
    }

    @GetMapping(
            value = "/rooms/{roomId}/service-settings",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> roomList(OperationContext r, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/service-settings", "GET", service.roomList(r, roomId));
    }

    @GetMapping(value = "/invoices", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> invoiceList(
            OperationContext r,
            @RequestParam(required = false) Long contractId,
            @RequestParam(required = false) String billingPeriod,
            @RequestParam(required = false) String status) {
        return ApiResponseDto.ok(
                "/api/v1/invoices",
                "GET",
                service.invoiceList(r, contractId, billingPeriod, status));
    }

    @GetMapping(value = "/invoices/{invoiceId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> invoiceDetail(
            OperationContext r, @PathVariable("invoiceId") Long invoiceId) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}", "GET", service.invoiceDetail(r, invoiceId));
    }

    @GetMapping(
            value = "/contracts/{contractId}/invoice-preview",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> invoicePreview(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestParam("billingPeriod") String billingPeriod) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/invoice-preview",
                "GET",
                service.invoicePreview(r, contractId, billingPeriod));
    }

    @GetMapping(
            value = "/houses/{houseId}/invoice-batch-preview",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> invoiceBatchPreview(
            OperationContext r,
            @PathVariable("houseId") Long houseId,
            @RequestParam("billingPeriod") String billingPeriod) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/invoice-batch-preview",
                "GET",
                service.invoiceBatchPreview(r, houseId, billingPeriod));
    }

    @PostMapping(
            value = "/houses/{houseId}/invoice-batches",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> createInvoiceBatch(
            OperationContext r, @PathVariable("houseId") Long houseId, @RequestBody JsonNode body) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/invoice-batches",
                "POST",
                service.createInvoiceBatch(r, houseId, body));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/invoices", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> createInvoice(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/invoices", "POST", service.createInvoice(r, b));
    }

    @PatchMapping(value = "/invoices/{invoiceId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> updateInvoice(
            OperationContext r,
            @PathVariable("invoiceId") Long invoiceId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}", "PATCH", service.updateInvoice(r, invoiceId, b));
    }

    @PostMapping(value = "/invoices/{invoiceId}/issue", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> issue(OperationContext r, @PathVariable("invoiceId") Long invoiceId) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}/issue", "POST", service.issue(r, invoiceId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(
            value = "/invoices/{invoiceId}/payment-confirmation",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> pay(OperationContext r, @PathVariable("invoiceId") Long invoiceId) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}/payment-confirmation",
                "POST",
                service.pay(r, invoiceId));
    }

    @PostMapping(
            value = "/invoices/{invoiceId}/cancel",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> cancel(
            OperationContext r,
            @PathVariable("invoiceId") Long invoiceId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}/cancel", "POST", service.cancel(r, invoiceId, b));
    }

    @PostMapping(
            value = "/invoices/{invoiceId}/replacements",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> replacement(
            OperationContext r,
            @PathVariable("invoiceId") Long invoiceId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/invoices/{invoiceId}/replacements",
                "POST",
                service.replacement(r, invoiceId, b));
    }
}

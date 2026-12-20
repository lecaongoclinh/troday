package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.PostService;
import com.troday.api.service.RoomSearchProfiles;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class PostController {
    private final PostService service;
    private final RoomSearchProfiles profiles;

    public PostController(PostService service, RoomSearchProfiles profiles) {
        this.service = service;
        this.profiles = profiles;
    }

    @GetMapping("/landlord/posts")
    public ApiResponseDto<?> landlordPosts(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/landlord/posts", "GET", service.landlordPosts(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/posts")
    public ApiResponseDto<?> create(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/posts", "POST", service.create(r, b));
    }

    @PatchMapping("/posts/{postId}")
    public ApiResponseDto<?> update(
            OperationContext r, @PathVariable("postId") Long postId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/posts/{postId}", "PATCH", service.update(r, postId, b));
    }

    @GetMapping("/admin/posts")
    public ApiResponseDto<?> adminList(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/admin/posts", "GET", service.adminList(r));
    }

    @PostMapping("/admin/posts/{postId}/decision")
    public ApiResponseDto<?> decision(
            OperationContext r, @PathVariable("postId") Long postId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/posts/{postId}/decision", "POST", service.decision(r, postId, b));
    }

    @PostMapping("/posts/{postId}/hide")
    public ApiResponseDto<?> hide(
            OperationContext r, @PathVariable("postId") Long postId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/posts/{postId}/hide", "POST", service.hide(r, postId, b));
    }

    @PostMapping("/admin/posts/{postId}/restore")
    public ApiResponseDto<?> restore(OperationContext r, @PathVariable("postId") Long postId) {
        return ApiResponseDto.ok(
                "/api/v1/admin/posts/{postId}/restore", "POST", service.restore(r, postId));
    }

    @GetMapping("/posts")
    public ApiResponseDto<?> explore(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/posts", "GET", service.explore(r));
    }

    @GetMapping("/recommendations/rooms")
    public ApiResponseDto<?> recommendations(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/recommendations/rooms", "GET", service.recommendations(r));
    }

    @GetMapping("/me/room-search-profile")
    public ApiResponseDto<?> roomSearchProfile(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/room-search-profile", "GET", profiles.get(r));
    }

    @PutMapping("/me/room-search-profile")
    public ApiResponseDto<?> saveRoomSearchProfile(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/me/room-search-profile", "PUT", profiles.put(r, b));
    }

    @GetMapping("/me/room-saved-search")
    public ApiResponseDto<?> savedRoomSearch(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/room-saved-search", "GET", profiles.getSavedSearch(r));
    }

    @PutMapping("/me/room-saved-search")
    public ApiResponseDto<?> saveRoomSearch(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/me/room-saved-search", "PUT", profiles.putSavedSearch(r, b));
    }

    @GetMapping("/posts/{postId}")
    public ApiResponseDto<?> detail(@PathVariable("postId") Long postId) {
        return ApiResponseDto.ok("/api/v1/posts/{postId}", "GET", service.publicDetail(postId));
    }

    @GetMapping("/me/favorites")
    public ApiResponseDto<?> favorites(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/favorites", "GET", service.favoriteList(r));
    }

    @PutMapping("/me/favorites/{postId}")
    public ApiResponseDto<?> favoriteAdd(OperationContext r, @PathVariable("postId") Long postId) {
        return ApiResponseDto.ok(
                "/api/v1/me/favorites/{postId}", "PUT", service.favoriteAdd(r, postId));
    }

    @DeleteMapping("/me/favorites/{postId}")
    public ApiResponseDto<?> favoriteRemove(
            OperationContext r, @PathVariable("postId") Long postId) {
        return ApiResponseDto.ok(
                "/api/v1/me/favorites/{postId}", "DELETE", service.favoriteRemove(r, postId));
    }
}

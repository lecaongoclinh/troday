package com.troday.api.controller;
import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.service.GroupChatService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/v1/chat-groups")
public class GroupChatController {
    private final GroupChatService service;
    public GroupChatController(GroupChatService service) { this.service=service; }
    @GetMapping public ApiResponseDto<?> list(HttpServletRequest r) { return service.list(r); }
    @GetMapping("/candidates") public ApiResponseDto<?> candidates(HttpServletRequest r) { return service.candidates(r); }
    @PostMapping public ApiResponseDto<?> create(HttpServletRequest r,@RequestBody JsonNode b) { return service.create(r,b); }
    @GetMapping("/{id}") public ApiResponseDto<?> detail(HttpServletRequest r,@PathVariable long id) { return service.detail(r,id); }
    @PostMapping("/{id}/response") public ApiResponseDto<?> respond(HttpServletRequest r,@PathVariable long id,@RequestBody JsonNode b) { return service.respond(r,id,b); }
    @PostMapping("/{id}/messages") public ApiResponseDto<?> send(HttpServletRequest r,@PathVariable long id,@RequestBody JsonNode b) { return service.send(r,id,b); }
    @PutMapping("/{id}/read-state") public ApiResponseDto<?> read(HttpServletRequest r,@PathVariable long id,@RequestBody JsonNode b) { return service.read(r,id,b); }
    @PostMapping("/{id}/leave") public ApiResponseDto<?> leave(HttpServletRequest r,@PathVariable long id) { return service.leave(r,id); }
}

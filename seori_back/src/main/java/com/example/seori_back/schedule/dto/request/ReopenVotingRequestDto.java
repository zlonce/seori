package com.example.seori_back.schedule.dto.request;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record ReopenVotingRequestDto(
        @NotNull
        LocalDateTime votingDeadline
) {}

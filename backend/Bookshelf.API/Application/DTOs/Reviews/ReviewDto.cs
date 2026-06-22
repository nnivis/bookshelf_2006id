namespace Bookshelf.API.Application.DTOs.Reviews;

public record ReviewDto(
    Guid Id,
    Guid BookId,
    string Username,
    string? AvatarUrl,
    string Text,
    DateTime CreatedAt,
    bool IsProfilePublic
);

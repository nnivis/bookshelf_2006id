namespace Bookshelf.API.Application.DTOs.Reviews;

public record CreateReviewRequest(Guid BookId, string Text);

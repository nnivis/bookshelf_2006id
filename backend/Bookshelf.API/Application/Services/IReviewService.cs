using Bookshelf.API.Application.DTOs.Reviews;

namespace Bookshelf.API.Application.Services;

public interface IReviewService
{
    Task<ReviewDto> CreateAsync(Guid userId, CreateReviewRequest request, CancellationToken ct = default);
    Task<ReviewDto> UpdateAsync(Guid reviewId, Guid userId, string text, CancellationToken ct = default);
    Task DeleteAsync(Guid reviewId, Guid userId, CancellationToken ct = default);
}

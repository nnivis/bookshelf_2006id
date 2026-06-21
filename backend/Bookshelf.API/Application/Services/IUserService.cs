using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Application.DTOs.Users;

namespace Bookshelf.API.Application.Services;

public interface IUserService
{
    Task<UserProfileDto> GetProfileAsync(string username, CancellationToken ct = default);
    Task<List<ReviewDto>> GetUserReviewsAsync(string username, CancellationToken ct = default);
    Task<UserProfileDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default);
}

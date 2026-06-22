using Bookshelf.API.Application.DTOs.Auth;
using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Application.DTOs.Users;

namespace Bookshelf.API.Application.Services;

public interface IUserService
{
    Task<UserProfileDto> GetProfileAsync(string username, CancellationToken ct = default);
    Task<List<ReviewDto>> GetUserReviewsAsync(string username, CancellationToken ct = default);
    Task<UserProfileDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default);
    Task<string> UpdateAvatarFileAsync(Guid userId, IFormFile file, string baseUrl, CancellationToken ct = default);
    Task<TokenResponse> ChangeUsernameAsync(Guid userId, ChangeUsernameRequest request, CancellationToken ct = default);
    Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct = default);
    Task<bool> TogglePrivacyAsync(Guid userId, CancellationToken ct = default);
    Task LogoutAllAsync(Guid userId, CancellationToken ct = default);
    Task DeleteAccountAsync(Guid userId, CancellationToken ct = default);
}

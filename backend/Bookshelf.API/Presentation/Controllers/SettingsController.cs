using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Bookshelf.API.Application.DTOs.Users;
using Bookshelf.API.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Bookshelf.API.Presentation.Controllers;

[ApiController]
[Route("api/settings")]
[Authorize]
public class SettingsController : ControllerBase
{
    private readonly IUserService _users;

    public SettingsController(IUserService users) => _users = users;

    [HttpPut("username")]
    [EnableRateLimiting("AuthPolicy")]
    public async Task<IActionResult> ChangeUsername([FromBody] ChangeUsernameRequest request, CancellationToken ct)
    {
        try
        {
            var tokens = await _users.ChangeUsernameAsync(GetCurrentUserId(), request, ct);
            return Ok(tokens);
        }
        catch (InvalidOperationException ex) { return Conflict(new { error = ex.Message }); }
    }

    [HttpPut("password")]
    [EnableRateLimiting("AuthPolicy")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken ct)
    {
        try
        {
            await _users.ChangePasswordAsync(GetCurrentUserId(), request, ct);
            return NoContent();
        }
        catch (UnauthorizedAccessException ex) { return Unauthorized(new { error = ex.Message }); }
        catch (ArgumentException ex)           { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        try
        {
            var profile = await _users.UpdateProfileAsync(GetCurrentUserId(), request, ct);
            return Ok(profile);
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    [HttpPost("avatar/upload")]
    public async Task<IActionResult> UploadAvatar(IFormFile file, CancellationToken ct)
    {
        try
        {
            var baseUrl = $"{Request.Scheme}://{Request.Host}";
            var avatarUrl = await _users.UpdateAvatarFileAsync(GetCurrentUserId(), file, baseUrl, ct);
            return Ok(new { avatarUrl });
        }
        catch (ArgumentException ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("privacy")]
    public async Task<IActionResult> TogglePrivacy(CancellationToken ct)
    {
        var isPublic = await _users.TogglePrivacyAsync(GetCurrentUserId(), ct);
        return Ok(new { isProfilePublic = isPublic });
    }

    [HttpPost("logout-all")]
    public async Task<IActionResult> LogoutAll(CancellationToken ct)
    {
        await _users.LogoutAllAsync(GetCurrentUserId(), ct);
        return NoContent();
    }

    [HttpDelete("account")]
    public async Task<IActionResult> DeleteAccount(CancellationToken ct)
    {
        try
        {
            await _users.DeleteAccountAsync(GetCurrentUserId(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}

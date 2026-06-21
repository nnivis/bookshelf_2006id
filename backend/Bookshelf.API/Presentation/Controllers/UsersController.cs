using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Bookshelf.API.Application.DTOs.Users;
using Bookshelf.API.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookshelf.API.Presentation.Controllers;

[ApiController]
[Route("api")]
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users)
    {
        _users = users;
    }

    [HttpGet("users/{username}")]
    public async Task<IActionResult> GetProfile(string username, CancellationToken ct)
    {
        try
        {
            var profile = await _users.GetProfileAsync(username, ct);
            return Ok(profile);
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    [HttpGet("users/{username}/reviews")]
    public async Task<IActionResult> GetUserReviews(string username, CancellationToken ct)
    {
        try
        {
            var reviews = await _users.GetUserReviewsAsync(username, ct);
            return Ok(reviews);
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        try
        {
            var profile = await _users.UpdateProfileAsync(GetCurrentUserId(), request, ct);
            return Ok(profile);
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}

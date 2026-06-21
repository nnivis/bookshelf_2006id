using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Bookshelf.API.Application.DTOs.Shelf;
using Bookshelf.API.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookshelf.API.Presentation.Controllers;

[ApiController]
[Route("api/shelf")]
[Authorize]
public class ShelfController : ControllerBase
{
    private readonly IShelfService _shelf;

    public ShelfController(IShelfService shelf)
    {
        _shelf = shelf;
    }

    [HttpGet]
    public async Task<IActionResult> GetShelf(CancellationToken ct)
    {
        var items = await _shelf.GetShelfAsync(GetCurrentUserId(), ct);
        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> Add([FromBody] AddToShelfRequest request, CancellationToken ct)
    {
        try
        {
            var item = await _shelf.AddAsync(GetCurrentUserId(), request, ct);
            return Ok(item);
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { error = ex.Message }); }
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateShelfRequest request, CancellationToken ct)
    {
        try
        {
            var item = await _shelf.UpdateAsync(id, GetCurrentUserId(), request, ct);
            return Ok(item);
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Remove(Guid id, CancellationToken ct)
    {
        try
        {
            await _shelf.RemoveAsync(id, GetCurrentUserId(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}

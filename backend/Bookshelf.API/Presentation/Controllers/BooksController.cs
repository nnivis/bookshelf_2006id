using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Bookshelf.API.Application.DTOs.Books;
using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Application.Services;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Presentation.Controllers;

[ApiController]
[Route("api/books")]
public class BooksController : ControllerBase
{
    private readonly IBookService _books;
    private readonly AppDbContext _db;

    public BooksController(IBookService books, AppDbContext db)
    {
        _books = books;
        _db = db;
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string q, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(q))
            return BadRequest(new { error = "Query is required." });

        var results = await _books.SearchAsync(q, ct);
        return Ok(results);
    }

    // {id} — либо Guid (кэшированная/кастомная книга), либо OL ключ (например OL45804W)
    [HttpGet("{id}")]
    public async Task<IActionResult> GetBook(string id, CancellationToken ct)
    {
        if (Guid.TryParse(id, out var guid))
        {
            var book = await _books.GetByIdAsync(guid, ct);
            return book is null ? NotFound() : Ok(book);
        }

        var olBook = await _books.GetByKeyAsync(id, ct);
        return olBook is null ? NotFound() : Ok(olBook);
    }

    [HttpGet("{id:guid}/reviews")]
    public async Task<IActionResult> GetReviews(Guid id, CancellationToken ct)
    {
        var reviews = await _db.Reviews
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.BookId == id)
            .Select(r => new ReviewDto(r.Id, r.BookId, r.User.Username, r.User.AvatarUrl, r.Text, r.CreatedAt, r.User.IsProfilePublic))
            .ToListAsync(ct);

        return Ok(reviews);
    }

    [HttpPost("custom")]
    [Authorize]
    public async Task<IActionResult> CreateCustom([FromBody] CreateCustomBookRequest request, CancellationToken ct)
    {
        var book = await _books.CreateCustomAsync(GetCurrentUserId(), request, ct);
        return Ok(book);
    }

    [HttpPut("custom/{id:guid}")]
    [Authorize]
    public async Task<IActionResult> UpdateCustom(Guid id, [FromBody] CreateCustomBookRequest request, CancellationToken ct)
    {
        try
        {
            var book = await _books.UpdateCustomAsync(id, GetCurrentUserId(), request, ct);
            return Ok(book);
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    [HttpDelete("custom/{id:guid}")]
    [Authorize]
    public async Task<IActionResult> DeleteCustom(Guid id, CancellationToken ct)
    {
        try
        {
            await _books.DeleteCustomAsync(id, GetCurrentUserId(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}

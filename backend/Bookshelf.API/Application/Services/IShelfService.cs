using Bookshelf.API.Application.DTOs.Shelf;

namespace Bookshelf.API.Application.Services;

public interface IShelfService
{
    Task<List<UserBookDto>> GetShelfAsync(Guid userId, CancellationToken ct = default);
    Task<UserBookDto> AddAsync(Guid userId, AddToShelfRequest request, CancellationToken ct = default);
    Task<UserBookDto> UpdateAsync(Guid userBookId, Guid userId, UpdateShelfRequest request, CancellationToken ct = default);
    Task RemoveAsync(Guid userBookId, Guid userId, CancellationToken ct = default);
}

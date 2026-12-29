using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace cjoli.Server.Services
{
    public class StorageService
    {
        private readonly BlobServiceClient _blobServiceClient;
        public StorageService(IConfiguration configuation)
        {
            _blobServiceClient = new(configuation.GetConnectionString("AzureStorage"));
        }

        public string GetUrl(string uid) => _blobServiceClient.GetBlobContainerClient(uid).Uri.AbsoluteUri + "/";

        public virtual async Task<string> SaveBlob(Stream data, string uid, string name, string contentType, string? cacheControl = null)
        {
            var container = _blobServiceClient.GetBlobContainerClient(uid);
            // public read: the gallery loads the images straight from their blob url
            await container.CreateIfNotExistsAsync(PublicAccessType.Blob);
            var blob = container.GetBlobClient(name);
            await blob.UploadAsync(data, new BlobUploadOptions { HttpHeaders = new BlobHttpHeaders { ContentType = contentType, CacheControl = cacheControl } });
            return blob.Uri.AbsoluteUri;
        }

        public void DeleteBlob(string uid, string name)
        {
            var container = _blobServiceClient.GetBlobContainerClient(uid);
            var blob = container.GetBlobClient(name);
            blob.DeleteIfExists();
        }
    }
}

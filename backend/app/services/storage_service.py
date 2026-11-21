import os
import logging
from typing import Optional, Dict, Any
from app.core.config import settings

logger = logging.getLogger(__name__)

try:
    import boto3
    from botocore.config import Config
    BOTO3_AVAILABLE = True
except ImportError:
    BOTO3_AVAILABLE = False


class StorageService:
    """
    Persistent Object Storage Service for Invoices.
    Supports Cloudflare R2, AWS S3, and S3-compatible managed object stores on Render.
    Falls back gracefully to local storage in development when credentials are not configured.
    """

    def __init__(self):
        self.local_storage_dir = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "storage", "invoices")
        )
        os.makedirs(self.local_storage_dir, exist_ok=True)

    @property
    def is_configured(self) -> bool:
        """Returns True if full S3 / Cloudflare R2 credentials are set in environment."""
        return bool(
            BOTO3_AVAILABLE
            and settings.S3_ENDPOINT_URL
            and settings.S3_ACCESS_KEY_ID
            and settings.S3_SECRET_ACCESS_KEY
            and settings.S3_BUCKET_NAME
        )

    def _get_s3_client(self):
        """Builds an authenticated S3 client targeting Cloudflare R2 or AWS S3."""
        if not self.is_configured:
            return None
        return boto3.client(
            "s3",
            endpoint_url=settings.S3_ENDPOINT_URL,
            aws_access_key_id=settings.S3_ACCESS_KEY_ID,
            aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
            region_name=settings.S3_REGION_NAME or "auto",
            config=Config(signature_version="s3v4"),
        )

    def upload_invoice_pdf(
        self, pdf_bytes: bytes, filename: str, stay_id: int
    ) -> Dict[str, Any]:
        """
        Uploads an invoice PDF to persistent object storage.
        If S3/R2 is not configured, saves locally and logs instructions.
        """
        storage_key = f"invoices/{filename}"

        if self.is_configured:
            try:
                s3 = self._get_s3_client()
                s3.put_object(
                    Bucket=settings.S3_BUCKET_NAME,
                    Key=storage_key,
                    Body=pdf_bytes,
                    ContentType="application/pdf",
                )
                logger.info(f"Successfully uploaded invoice {filename} to S3/R2 bucket '{settings.S3_BUCKET_NAME}'")

                if settings.S3_PUBLIC_URL:
                    public_url = f"{settings.S3_PUBLIC_URL.rstrip('/')}/{storage_key}"
                else:
                    # Generate presigned URL (valid for 7 days)
                    public_url = s3.generate_presigned_url(
                        "get_object",
                        Params={"Bucket": settings.S3_BUCKET_NAME, "Key": storage_key},
                        ExpiresIn=60 * 60 * 24 * 7,
                    )

                return {
                    "storage_key": storage_key,
                    "public_url": public_url,
                    "provider": "s3_compatible",
                    "is_mock": False,
                }
            except Exception as e:
                logger.warning(
                    f"S3/R2 upload failed ({str(e)}). Falling back to local storage.",
                    exc_info=True,
                )

        # Fallback to local storage
        local_path = os.path.join(self.local_storage_dir, filename)
        with open(local_path, "wb") as f:
            f.write(pdf_bytes)

        # In fallback mode, the download URL routes through the backend endpoint
        backend_url = f"/api/v1/invoices/{stay_id}/pdf"

        return {
            "storage_key": f"local://invoices/{filename}",
            "public_url": backend_url,
            "provider": "local_fallback",
            "is_mock": True,
        }

    def get_invoice_pdf(self, storage_key: str, filename: Optional[str] = None) -> Optional[bytes]:
        """
        Retrieves PDF bytes from storage (S3/R2 or local fallback).
        """
        if storage_key.startswith("local://"):
            local_filename = storage_key.replace("local://invoices/", "")
            local_path = os.path.join(self.local_storage_dir, local_filename)
            if os.path.exists(local_path):
                with open(local_path, "rb") as f:
                    return f.read()
            return None

        if self.is_configured:
            try:
                s3 = self._get_s3_client()
                response = s3.get_object(Bucket=settings.S3_BUCKET_NAME, Key=storage_key)
                return response["Body"].read()
            except Exception as e:
                logger.error(f"Failed to fetch {storage_key} from S3/R2: {str(e)}")

        # Fallback check by filename in local dir
        if filename:
            local_path = os.path.join(self.local_storage_dir, filename)
            if os.path.exists(local_path):
                with open(local_path, "rb") as f:
                    return f.read()

        return None

    def get_configuration_status(self) -> Dict[str, Any]:
        """Returns storage configuration details without revealing secrets."""
        return {
            "configured": self.is_configured,
            "provider": "Cloudflare R2 / AWS S3" if self.is_configured else "Local Filesystem Fallback",
            "bucket_name": settings.S3_BUCKET_NAME or None,
            "endpoint_configured": bool(settings.S3_ENDPOINT_URL),
            "region": settings.S3_REGION_NAME or "auto",
            "public_url_configured": bool(settings.S3_PUBLIC_URL),
        }


storage_service = StorageService()


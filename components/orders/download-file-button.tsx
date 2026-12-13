'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { DeliveryFile } from '@/types';
import { fetchWithFreshSignedUrl } from '@/lib/platform-deliveries';
import { useVaultStore } from '@/store/use-vault-store';
import { Button, type ButtonProps } from '@/components/ui/button';

interface DownloadFileButtonProps {
  orderId: string;
  file: DeliveryFile;
  label?: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
}

interface SignedUrlPayload {
  signedUrl: string;
  fileName: string;
  expiresInSeconds: number;
}

async function requestSignedUrl(fileId: string): Promise<SignedUrlPayload> {
  const response = await fetch(
    `/api/orders/deliveries/${encodeURIComponent(fileId)}/download`,
    { method: 'POST', cache: 'no-store' },
  );

  const json = (await response.json().catch(() => ({}))) as {
    data?: SignedUrlPayload;
    message?: string;
  };

  if (!response.ok || !json.data?.signedUrl) {
    throw new Error(json.message ?? 'Unable to prepare this download.');
  }
  return json.data;
}

async function fetchFileBlob(signedUrl: string): Promise<Blob | null> {
  const response = await fetch(signedUrl, { cache: 'no-store' });
  if (!response.ok) return null;
  return response.blob();
}

/**
 * Explicit user-triggered private download.
 *
 * The server verifies ownership and signs a 60-second URL per click. If that
 * URL expires before the browser fetches it, one fresh URL is requested before
 * reporting failure.
 */
export function DownloadFileButton({
  orderId,
  file,
  label = 'Download File (.xlsx)',
  variant = 'emerald',
  size = 'sm',
  className,
}: DownloadFileButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const recordFileDownload = useVaultStore((s) => s.recordFileDownload);

  const handleClick = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const result = await fetchWithFreshSignedUrl({
        requestSignedUrl: () => requestSignedUrl(file.id),
        fetchBlob: fetchFileBlob,
      });

      if (!result) {
        toast.error('This delivery file is not available right now. Please try again.');
        return;
      }

      const objectUrl = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = result.fileName;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      recordFileDownload(orderId, result.fileName);
      toast.success(`Downloaded ${result.fileName}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to start download. Please try again.',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={downloading}
      onClick={handleClick}
      className={className}
    >
      {downloading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Downloading...</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </Button>
  );
}

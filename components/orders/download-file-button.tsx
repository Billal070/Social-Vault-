'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { DeliveryFile } from '@/types';
import { createDeliverySignedUrl } from '@/services/order-service';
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

/**
 * Explicit user-triggered download control.
 * Never auto-downloads on mount or route transitions; always shows a downloading state
 * and clear success or error feedback.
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
      if (file.storageBucket && file.storagePath) {
        const signedUrl = await createDeliverySignedUrl(file.storageBucket, file.storagePath);
        if (!signedUrl) {
          toast.error('This delivery file is not available right now. Please try again later.');
          return;
        }
        const link = document.createElement('a');
        link.href = signedUrl;
        link.download = file.fileName;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        recordFileDownload(orderId, file.fileName);
        toast.success(`Downloaded ${file.fileName}`);
        return;
      }

      toast.error('Your delivery file is still being prepared. Please check back shortly.');
    } catch {
      toast.error('Unable to start download. Please try again.');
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

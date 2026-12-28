import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isOrganizationPreviewEnabled } from '@/lib/learning/organization-preview.mjs';
import WhiteLabelBuilder from '@/components/WhiteLabelBuilder';
import './white-label.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = {
  title:'White-Label Builder | TCF Learn',
  robots:{index:false,follow:false},
};

export default function WhiteLabelBuilderPage() {
  if (!isOrganizationPreviewEnabled(process.env)) notFound();
  return <WhiteLabelBuilder />;
}

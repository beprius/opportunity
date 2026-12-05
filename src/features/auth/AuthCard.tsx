import type { ReactNode } from 'react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card, CardBody } from '@/components/ui';

export function AuthCard({ title, children, footer }: { title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <PublicLayout hideAuthLinks>
      <div className="mx-auto flex max-w-md flex-col px-4 py-10">
        <Card>
          <CardBody className="space-y-5 p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {children}
          </CardBody>
        </Card>
        {footer && <div className="mt-4 text-center text-sm text-slate-700">{footer}</div>}
      </div>
    </PublicLayout>
  );
}

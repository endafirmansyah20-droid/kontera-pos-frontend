import React from 'react';
import BackupDatabase from '../components/BackupDatabase';
import { PageHeader } from '../components/UI';

export default function DatabasePage() {
  return (
    <div className="animate-fade-in-up max-w-4xl pb-24 lg:pb-0">
      <PageHeader title="Database" subtitle="Cadangan data semua toko" />
      <BackupDatabase />
    </div>
  );
}

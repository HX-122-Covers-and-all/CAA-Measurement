import { observer } from 'mobx-react-lite';
import { AccessGate } from '@/features/auth/AccessGate';
import { useStores } from '@/hooks/useStores';
import { JobsList } from './JobsList';

export const JobsPage = observer(function JobsPage() {
  const { auth } = useStores();
  if (!auth.canSeeJobs) {
    return <AccessGate title="Jobs are for Admins only" text="Ask an Admin if you need to know how a project is processing." />;
  }
  return <JobsList />;
});

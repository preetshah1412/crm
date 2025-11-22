import { Navigate } from 'react-router-dom';

import { useAuth } from '@/utils/auth';

const HomeRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Navigate to="/auth/login" replace />;
};

export default HomeRedirect;

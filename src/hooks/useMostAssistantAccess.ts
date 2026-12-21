import { useContext } from 'react';
import { AuthContext } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';

export const useMostAssistantAccess = () => {
  const { user, token } = useContext(AuthContext);
  const { permissions, isLoaded, error, canAccess } = usePermissions();
  const matchesScope = permissions.user_id === user?.id && permissions.organization_id === user?.current_organization_id;
  return {
    ready: Boolean(error || (isLoaded && matchesScope)),
    allowed: Boolean(user && token && isLoaded && !error && matchesScope && canAccess({ permission: 'ai_assistant.chat', module: 'ai-assistant', interface: 'lk', requireAll: true })),
  };
};

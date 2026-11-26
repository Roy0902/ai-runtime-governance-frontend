import type { ReactNode } from 'react';
import { Box, Button, Heading, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { useAuthentication } from '../../AuthenticationContext';
import { hasPermission } from '../../authorization';
import { t } from '../../i18n';

/**
 * Client-side route guard. The backend remains the authority: this only
 * prevents a signed-in account from opening a page it cannot use.
 *
 * <p>Rendered inside the authenticated application shell, so it deliberately
 * does not render another header.
 */
export function RequirePermission({
  permission,
  children,
}: {
  permission: string;
  children: ReactNode;
}) {
  const { context } = useAuthentication();
  const permissions = context?.permissions;
  // The sign-in response does not carry the permission list; the shell refreshes
  // the full context immediately afterwards. Do not flash a 403 in that window.
  const denied = permissions !== undefined && !hasPermission(permissions, permission);
  if (denied) {
    return (
      <Box
        as="section"
        role="alert"
        maxW="44rem"
        mx="auto"
        my={{ base: '6', md: '10' }}
        p={{ base: '6', md: '10' }}
        borderWidth="1px"
        borderColor="governance.line"
        borderRadius="xl"
        bg="white"
        textAlign="center"
      >
        <Text mb="2" color="governance.primary" fontSize="xs" fontWeight="bold" textTransform="uppercase">
          {t('errors.forbiddenEyebrow')}
        </Text>
        <Heading fontFamily="heading" fontSize="2xl">{t('errors.forbiddenTitle')}</Heading>
        <Text mt="2" color="governance.muted">{t('errors.forbiddenDescription')}</Text>
        <Button asChild mt="5" variant="outline">
          <Link to="/account">{t('errors.returnToAccount')}</Link>
        </Button>
      </Box>
    );
  }
  return <>{children}</>;
}

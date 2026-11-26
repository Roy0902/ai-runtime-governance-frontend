import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Heading,
  Stack,
  Text,
} from '@chakra-ui/react';
import { ChevronDown, ChevronUp, RefreshCw, ScrollText, TriangleAlert } from 'lucide-react';
import { ApiError } from '../../ApplicationApiClient';
import { LoadMoreButton } from '../../components/ui/LoadMoreButton';
import { formatDateTime } from '../../format/date';
import { t } from '../../i18n';
import type { DiagnosticLevel, DiagnosticLogEntry } from './DiagnosticLogsApi';
import { useDiagnosticLogs } from './useDiagnosticLogs';

type Filter = 'ALL' | DiagnosticLevel;

function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return t('logs.loadFailed');
}

function shortId(value: string): string {
  return value.slice(-8);
}

function levelPalette(level: DiagnosticLevel): string {
  return level === 'ERROR' ? 'red' : 'orange';
}

function LogEntry({
  entry,
  expanded,
  onToggle,
}: {
  entry: DiagnosticLogEntry;
  expanded: boolean;
  onToggle: () => void;
}) {
  const hasDetail = Boolean(entry.detail && entry.detail.trim());
  return (
    <Box
      as="li"
      p={{ base: '4', md: '5' }}
      borderWidth="1px"
      borderColor="governance.line"
      borderLeftWidth="4px"
      borderLeftColor={entry.level === 'ERROR' ? 'red.500' : 'orange.400'}
      borderRadius="lg"
      bg="white"
    >
      <Flex justify="space-between" align="flex-start" gap="3" wrap="wrap">
        <HStack gap="2" flexWrap="wrap">
          <Badge colorPalette={levelPalette(entry.level)} variant="subtle">
            {entry.level === 'ERROR' ? t('logs.errors') : t('logs.warnings')}
          </Badge>
          <Badge colorPalette="gray" variant="outline">{entry.source}</Badge>
          {entry.code ? (
            <Text color="governance.muted" fontFamily="mono" fontSize="xs">{entry.code}</Text>
          ) : null}
        </HStack>
        <Text color="governance.muted" fontSize="xs" whiteSpace="nowrap">
          {formatDateTime(entry.createdAt, '', 'local')}
        </Text>
      </Flex>

      <Text mt="3" color="governance.ink" fontSize="sm" fontWeight="semibold" overflowWrap="anywhere">
        {entry.message}
      </Text>

      <HStack mt="3" gap="3" flexWrap="wrap" color="governance.muted" fontSize="xs">
        {entry.traceId ? (
          <Text title={entry.traceId}>{t('logs.trace', { id: shortId(entry.traceId) })}</Text>
        ) : null}
        {entry.requestPath ? (
          <Text fontFamily="mono" overflowWrap="anywhere">{entry.requestPath}</Text>
        ) : null}
        {hasDetail ? (
          <Button
            size="xs"
            variant="ghost"
            colorPalette="green"
            aria-expanded={expanded}
            onClick={onToggle}
          >
            {expanded
              ? <ChevronUp size={14} aria-hidden="true" />
              : <ChevronDown size={14} aria-hidden="true" />}
            {expanded ? t('logs.hideDetails') : t('logs.showDetails')}
          </Button>
        ) : null}
      </HStack>

      {expanded && hasDetail ? (
        <Box
          as="pre"
          mt="3"
          maxH="22rem"
          overflow="auto"
          p="3"
          borderRadius="md"
          bg="governance.canvas"
          fontFamily="mono"
          fontSize="xs"
          whiteSpace="pre-wrap"
          overflowWrap="anywhere"
        >
          {entry.detail}
        </Box>
      ) : null}
    </Box>
  );
}

export function DiagnosticLogsPage() {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const level: DiagnosticLevel | null = filter === 'ALL' ? null : filter;
  const { items, counts, nextCursor, loading, pending, error, refresh, loadMore } =
    useDiagnosticLogs(level);

  const toggle = (id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const total = (counts?.warn ?? 0) + (counts?.error ?? 0);
  const emptyKey = filter === 'WARN'
    ? 'logs.emptyWarn'
    : filter === 'ERROR'
      ? 'logs.emptyError'
      : 'logs.emptyAll';

  const filters: { value: Filter; label: string; count: number | null }[] = [
    { value: 'ALL', label: t('logs.all'), count: counts ? total : null },
    { value: 'WARN', label: t('logs.warnings'), count: counts?.warn ?? null },
    { value: 'ERROR', label: t('logs.errors'), count: counts?.error ?? null },
  ];

  return (
    <Container maxW="1440px" py={{ base: '6', md: '10' }} px={{ base: '4', md: '8' }}>
      <Flex justify="space-between" align="flex-end" gap="6" wrap="wrap">
        <Box>
          <Text mb="2" color="governance.primary" fontSize="xs" fontWeight="bold" textTransform="uppercase">
            {t('logs.eyebrow')}
          </Text>
          <Heading as="h1" fontFamily="heading" fontSize={{ base: '2xl', md: '3xl' }}>
            {t('logs.title')}
          </Heading>
          <Text mt="2" maxW="52rem" color="governance.muted">
            {t('logs.description')}
          </Text>
        </Box>
        <Button variant="outline" type="button" onClick={refresh} disabled={loading}>
          <RefreshCw size={16} aria-hidden="true" /> {t('logs.refresh')}
        </Button>
      </Flex>

      <HStack mt="6" gap="2" flexWrap="wrap" role="group" aria-label={t('logs.filtersAria')}>
        {filters.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={filter === option.value ? 'subtle' : 'outline'}
            colorPalette={option.value === 'ERROR' ? 'red' : 'green'}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
            {option.count !== null ? ` (${option.count})` : ''}
          </Button>
        ))}
      </HStack>

      <Box
        as="section"
        aria-label={t('logs.title')}
        mt="4"
        p={{ base: '4', md: '6' }}
        borderWidth="1px"
        borderColor="governance.line"
        borderRadius="xl"
        bg="white"
      >
        <Flex justify="space-between" align="center" gap="3" mb="4" wrap="wrap">
          <HStack gap="2" color="governance.muted" fontSize="xs">
            <ScrollText size={14} aria-hidden="true" />
            <Text>{t('logs.retention')}</Text>
          </HStack>
          <Text color="governance.muted" fontSize="xs">{t('logs.autoRefresh')}</Text>
        </Flex>

        {loading ? (
          <Text role="status" color="governance.muted" fontSize="sm">{t('logs.loading')}</Text>
        ) : null}

        {error ? (
          <Flex role="alert" justify="space-between" align="center" gap="4" p="3" borderRadius="md" bg="red.50" color="red.800">
            <Text>{errorText(error)}</Text>
            <Button size="sm" variant="outline" onClick={refresh}>{t('common.tryAgain')}</Button>
          </Flex>
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <Flex direction="column" align="center" py="10" textAlign="center">
            <Box p="3" borderRadius="full" bg="governance.canvas" color="governance.primary" aria-hidden="true">
              <TriangleAlert size={20} />
            </Box>
            <Text mt="3" fontWeight="semibold" fontSize="sm">{t(emptyKey)}</Text>
            <Text mt="1" color="governance.muted" fontSize="xs">{t('logs.emptyDescription')}</Text>
          </Flex>
        ) : null}

        {!error && items.length > 0 ? (
          <Stack as="ul" aria-label={t('logs.title')} listStyle="none" gap="3" p="0" m="0">
            {items.map((entry) => (
              <LogEntry
                key={entry.id}
                entry={entry}
                expanded={expanded.has(entry.id)}
                onToggle={() => toggle(entry.id)}
              />
            ))}
          </Stack>
        ) : null}

        <LoadMoreButton
          hasMore={nextCursor !== null}
          loading={pending}
          label={t('logs.loadMore')}
          loadingLabel={t('logs.loadingMore')}
          onClick={loadMore}
        />
      </Box>
    </Container>
  );
}

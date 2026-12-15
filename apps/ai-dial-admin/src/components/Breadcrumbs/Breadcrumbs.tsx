'use client';

import { FC, useState, useEffect, useMemo, useCallback } from 'react';
import classNames from 'classnames';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useI18n, useCurrentLocale } from '@/src/locales/client';
import {
  enrichDetailsWithFolderBreadcrumbs,
  getBreadcrumbs,
  getEntityFolderPath,
  getFolderContext,
  shouldEnrichDetailsWithFolderBreadcrumbs,
} from '@/src/components/Breadcrumbs/utils';
import { Breadcrumb } from '@/src/components/Breadcrumbs/models';
import CopyButton from '@/src/components/Common/CopyButton/CopyButton';
import { EntityFieldsI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { Breadcrumbs as KitBreadcrumbs, BreadcrumbsItem, BreadcrumbsSize } from '@epam/ai-dial-ui-kit';

interface Props {
  mobile: boolean;
  isDetail?: boolean;
}

const Breadcrumbs: FC<Props> = ({ mobile, isDetail = false }) => {
  const pathname = usePathname();
  const router = useRouter();
  const entityPath = useSearchParams()?.get('path');
  const t = useI18n();
  const currentLocale = useCurrentLocale();
  const { featureFlags } = useAppContext();
  const folderContext = pathname ? getFolderContext?.(pathname, currentLocale)?.() : undefined;

  const basicBreadcrumbs = useMemo(() => {
    if (!pathname) {
      return [];
    }
    return getBreadcrumbs(pathname, currentLocale, featureFlags.adminApiEnabled);
  }, [pathname, currentLocale, featureFlags.adminApiEnabled]);

  const [enrichedBreadcrumbs, setEnrichedBreadcrumbs] = useState<Breadcrumb[] | null>(null);

  const setFilePath = folderContext?.setFilePath;
  const fetchFiles = folderContext?.fetchFiles;
  const fetchFolderHierarchy = folderContext?.fetchFolderHierarchy;
  const listHref = basicBreadcrumbs[0]?.href;

  // A folder crumb on a details page selects that folder and goes back to the list. The tree may not hold
  // the folder's ancestors (e.g. a direct load of the details page), so the whole chain is loaded and
  // expanded; a single fetch would only place a folder directly under an already loaded parent.
  const onOpenFolder = useCallback(
    (folderPath: string) => {
      setFilePath?.(folderPath);
      if (fetchFolderHierarchy) {
        fetchFolderHierarchy(folderPath, true);
      } else {
        fetchFiles?.(folderPath);
      }
      if (listHref) {
        router.push(listHref);
      }
    },
    [setFilePath, fetchFiles, fetchFolderHierarchy, listHref, router],
  );

  useEffect(() => {
    if (!pathname) {
      setEnrichedBreadcrumbs(null);
      return;
    }
    if (shouldEnrichDetailsWithFolderBreadcrumbs(pathname, currentLocale) && setFilePath) {
      const folderPath = getEntityFolderPath(entityPath);
      setEnrichedBreadcrumbs(
        folderPath ? enrichDetailsWithFolderBreadcrumbs(basicBreadcrumbs, folderPath, onOpenFolder) : null,
      );
    } else {
      setEnrichedBreadcrumbs(null);
    }
  }, [pathname, currentLocale, basicBreadcrumbs, setFilePath, entityPath, onOpenFolder]);

  const breadcrumbs = enrichedBreadcrumbs ?? basicBreadcrumbs;

  const items = useMemo(
    () =>
      breadcrumbs.map(({ href, key, name, callback }): BreadcrumbsItem => {
        const label = key ? t(key) : name;

        if (callback) {
          return { label, onClick: () => callback(href) };
        }
        if (!href) {
          return { label };
        }
        return {
          label,
          href,
          onClick: (event) => {
            event.preventDefault();
            router.push(href);
          },
        };
      }),
    [breadcrumbs, router, t],
  );
  const finalLabel = items.at(-1)?.label;

  if (!pathname) {
    return null;
  }

  return (
    <div
      className={classNames(
        'min-w-0 flex-row items-center',
        isDetail
          ? 'flex gap-3 [&_svg]:size-5'
          : classNames('w-full pr-4', mobile ? 'lg:hidden flex shrink-0 pl-10 md:px-0 pb-2 mb-2' : 'lg:flex hidden'),
      )}
    >
      <div className={classNames(isDetail && 'min-w-0 overflow-hidden')}>
        <KitBreadcrumbs
          items={items}
          size={BreadcrumbsSize.Tiny}
          itemClassName={isDetail ? 'dial-h1-text' : 'aria-[current=page]:font-normal'}
        />
      </div>
      {isDetail && typeof finalLabel === 'string' && !!finalLabel && (
        <div className="shrink-0">
          <CopyButton value={finalLabel} valueLabel={t(EntityFieldsI18nKey.id)} />
        </div>
      )}
    </div>
  );
};

export default Breadcrumbs;

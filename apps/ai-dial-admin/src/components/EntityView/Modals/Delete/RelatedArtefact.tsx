import { Spinner } from '@epam/ai-dial-ui-kit';
import { FC, useEffect, useState } from 'react';

import { BaseEntity } from '@/src/models/dial/base-entity';
import { ApplicationRoute } from '@/src/types/routes';
import { getRelatedArtifacts, getRelatedColumns, getRelatedText, getWarningText } from './utils';
import { useI18n } from '@/src/locales/client';
import GridView from '@/src/components/Grid/GridView/GridView';

interface Props {
  entity: BaseEntity;
  view: ApplicationRoute;
}

const RelatedArtefacts: FC<Props> = ({ entity, view }) => {
  const t = useI18n();

  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<BaseEntity[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const entities = await getRelatedArtifacts(view, entity);
        if (isCurrent) setData(entities || []);
      } catch {
        // A failed lookup reads as nothing related, so the plain confirmation still works.
        if (isCurrent) setData([]);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [entity, view]);

  return (
    <div className="flex flex-col text-secondary dial-small-paragraph-text">
      <div className="flex-1 min-h-0 flex flex-col">
        {isLoading ? (
          <Spinner size={24} fullWidth />
        ) : (
          <>
            {!!data?.length && (
              <div className="flex flex-col gap-4">
                <p>{getWarningText(view, t)}</p>
                <div className="flex flex-col gap-2">
                  <h3 className="text-primary">
                    {getRelatedText(view, t)}: {data.length}
                  </h3>
                  <div className="flex-1 min-h-0">
                    <GridView rowData={data} columnDefs={getRelatedColumns(view)} />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default RelatedArtefacts;

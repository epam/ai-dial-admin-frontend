import { FC } from 'react';

interface Props {
  height: number;
}

const PackagesChartLoading: FC<Props> = ({ height }) => <div className="flex-1" style={{ minHeight: height }} />;

export default PackagesChartLoading;

import CountUp from '@components/CountUp';

interface StatisticProps {
  componentsicon: React.ReactNode;
  componentscat: string;
  catcounter: number;
}

function Statisticcomponent(props: StatisticProps) {
  return (
    <div className='statisticcomponent reveal'>
      <div className='statisticicondiv text-iris'>{props.componentsicon}</div>
      <h3 className='text-muted mt-7 text-lg tracking-normal font-normal'>{props.componentscat}</h3>
      <p className='text-4xl font-semibold mt-1'><CountUp value={props.catcounter} /></p>
    </div>
  );
}

export default Statisticcomponent;

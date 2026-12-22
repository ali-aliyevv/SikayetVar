import PageShell from "@components/PageShell";
import Section1 from "@components/MainPage/Section1";
import PopularComplaint from "@components/MainPage/PopularComplaint";
import Categories from "@components/MainPage/Categories";
import ComplaintStatistic from "@components/MainPage/ComplaintStatistic";

const Page = () => {
  return (
    <PageShell wide>
      <Section1 />
      <PopularComplaint />
      <Categories />
      <ComplaintStatistic />
    </PageShell>
  );
};

export default Page;

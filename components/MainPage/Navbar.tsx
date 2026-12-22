import NavMenu from '@components/MainPage/NavMenu';
import { currentUser } from '@lib/auth';

const Navbar = async () => {
  const user = await currentUser();
  return <NavMenu name={user?.name} isAdmin={user?.role === 'admin'} />;
};

export default Navbar;

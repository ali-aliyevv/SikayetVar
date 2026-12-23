import NavMenu from '@components/MainPage/NavMenu';
import { currentUser } from '@lib/auth';
import { unreadCount } from '@lib/queries';

const Navbar = async () => {
  const user = await currentUser();
  return <NavMenu name={user?.name} role={user?.role} unread={user ? await unreadCount(user.id) : 0} />;
};

export default Navbar;

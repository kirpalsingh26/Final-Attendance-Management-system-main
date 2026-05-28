import RoleAuth from '../../auth/RoleAuth'

export default function AdminLogin() {
  return <RoleAuth role="admin" mode="login" />
}

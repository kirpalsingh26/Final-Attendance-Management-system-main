import RoleAuth from '../../auth/RoleAuth'

export default function AdminRegister() {
  return <RoleAuth role="admin" mode="register" />
}

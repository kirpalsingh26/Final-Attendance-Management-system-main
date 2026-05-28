import RoleAuth from '../../auth/RoleAuth'

export default function TeacherLogin() {
  return <RoleAuth role="teacher" mode="login" />
}

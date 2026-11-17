export function validateLogin(username, password) {
  const errors = {}
  if (!username.trim()) errors.username = 'Vui lòng nhập tài khoản.'
  else if (username.length > 64) errors.username = 'Tài khoản tối đa 64 ký tự.'
  if (!password.trim()) errors.password = 'Vui lòng nhập mật khẩu.'
  return errors
}

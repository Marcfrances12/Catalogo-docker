const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^.{8,72}$/;

export function emailValido(email) {
  return EMAIL_REGEX.test(email.trim());
}

export function contrasenaValida(contrasena) {
  return PASSWORD_REGEX.test(contrasena);
}

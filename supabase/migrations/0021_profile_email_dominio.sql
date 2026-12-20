-- =========================================================
-- Correo público del perfil: pasa de la cuenta personal de Outlook al
-- correo del dominio. El seed 0011 dejó la dirección anterior y el CV
-- maestro del buscador de empleo (src/lib/jobs/master-cv.ts) lee este campo.
-- Solo toca perfiles que aún tengan la dirección vieja.
-- =========================================================

update profiles
  set email = 'contacto@diegoalejandromunoz.com',
      updated_at = now()
  where email = 'diego_8520@outlook.com';

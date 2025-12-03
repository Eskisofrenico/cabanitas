-- Política para que los usuarios autenticados puedan insertar su propio registro en la tabla 'cliente'
-- Esto es necesario para el proceso de registro de nuevos clientes

CREATE POLICY "cliente_propio_insert"
ON public.cliente
FOR INSERT
TO authenticated
WITH CHECK (
    email = auth.jwt()->>'email'
);


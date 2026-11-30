--------------------------------------------------------
-- datos_historicos_reportes.sql
-- Carga idempotente de categorías UICN, áreas, hatos, fauna,
-- personal, turistas y reservas multi-anuales (2022-2026).
-- Al ejecutarse después de plsql_reportes_control.sql, dispara
-- automáticamente los 7 triggers de auditoría y control.
--------------------------------------------------------

-- En servicios _high de Oracle Autonomous Database, Parallel DML viene activo por sesión
-- y bloquea múltiples INSERT...SELECT consecutivos sobre una misma tabla sin COMMIT intermedio.
ALTER SESSION DISABLE PARALLEL DML;

-- 1. Categorización oficial UICN sobre especies clave de Pampa Galeras
UPDATE ESPECIE SET estado_conservacion = 'CR', nombre_comun = NVL(nombre_comun, 'Cactus endémico de Galeras')
WHERE nombre_cientifico = 'Cumulopuntia galerasensis' AND NVL(estado_conservacion, 'X') <> 'CR';

UPDATE ESPECIE SET estado_conservacion = 'CR', nombre_comun = NVL(nombre_comun, 'Queñual altoandino')
WHERE nombre_cientifico = 'Polylepis triacontandra' AND NVL(estado_conservacion, 'X') <> 'CR';

UPDATE ESPECIE SET estado_conservacion = 'EN'
WHERE nombre_cientifico IN ('Leopardus jacobitus', 'Agriornis albicauda', 'Puya ponderosa', 'Puya hamata')
  AND NVL(estado_conservacion, 'X') <> 'EN';

UPDATE ESPECIE SET estado_conservacion = 'VU'
WHERE nombre_cientifico IN ('Hippocamelus antisensis', 'Vultur gryphus', 'Zaratornis stresemanni', 'Buddleja incana', 'Buddleja coriacea')
  AND NVL(estado_conservacion, 'X') <> 'VU';

UPDATE ESPECIE SET estado_conservacion = 'NT'
WHERE nombre_cientifico IN ('Phoenicopterus chilensis', 'Lama guanicoe', 'Puma concolor', 'Falco femoralis', 'Plegadis ridgwayi')
  AND NVL(estado_conservacion, 'X') <> 'NT';

UPDATE ESPECIE SET estado_conservacion = 'DD'
WHERE nombre_cientifico IN ('Liolaemus wari', 'Liolaemus williamsi', 'Auliscomys pictus', 'Polynoncus peruanus', 'Compsomyiops arequipensis')
  AND NVL(estado_conservacion, 'X') <> 'DD';

UPDATE ESPECIE SET estado_conservacion = 'LC'
WHERE estado_conservacion IS NULL
  AND clase IN ('Mammalia', 'Aves');

UPDATE ESPECIE SET estado_conservacion = 'LC'
WHERE estado_conservacion IS NULL
  AND familia IN ('Poaceae', 'Asteraceae', 'Fabaceae');

UPDATE ESPECIE SET estado_conservacion = 'NE'
WHERE estado_conservacion IS NULL;

-- 2. Sectores adicionales de conservación (RESERVA)
INSERT INTO RESERVA (nombre, ubicacion, superficie_ha, categoria)
SELECT 'Sector Sur Chaccllapampa', 'Lucanas, Ayacucho', 1850.00, 'Zona de Uso Sostenible'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM RESERVA WHERE nombre = 'Sector Sur Chaccllapampa');

INSERT INTO RESERVA (nombre, ubicacion, superficie_ha, categoria)
SELECT 'Corredor Biológico Galeras - Sondondo', 'Lucanas, Ayacucho', 3200.00, 'Corredor de Conservación'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM RESERVA WHERE nombre = 'Corredor Biológico Galeras - Sondondo');

-- 3. Hatos adicionales y actualización censal (activa trg_ctrl_censo_hato)
INSERT INTO HATO (id_reserva, cantidad_animales, zona)
SELECT 1, 185, 'Sector Pampa Central'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM HATO WHERE zona = 'Sector Pampa Central');

INSERT INTO HATO (id_reserva, cantidad_animales, zona)
SELECT 2, 95, 'Quebrada Cupitay'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM HATO WHERE zona = 'Quebrada Cupitay');

INSERT INTO HATO (id_reserva, cantidad_animales, zona)
SELECT (SELECT MIN(id_reserva) FROM RESERVA WHERE nombre = 'Sector Sur Chaccllapampa'), 130, 'Ladera Pedregosa Este'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM HATO WHERE zona = 'Ladera Pedregosa Este');

UPDATE HATO SET cantidad_animales = 168 WHERE zona = 'Zona Norte' AND cantidad_animales = 150;
UPDATE HATO SET cantidad_animales = 178 WHERE zona = 'Zona Sur'   AND cantidad_animales = 200;

-- 4. Individuos monitoreados adicionales (activa trg_ctrl_auditoria_animal)
INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Sector Pampa Central'), id_especie, 'F', 6, DATE '2023-05-14', 'Hembra líder de grupo familiar monitoreada por GPS'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Vicugna vicugna'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Hembra líder de grupo familiar%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Sector Pampa Central'), id_especie, 'M', 4, DATE '2023-08-20', 'Macho relincho territorial en buen estado sanitario'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Vicugna vicugna'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Macho relincho territorial%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Ladera Pedregosa Este'), id_especie, 'F', 5, DATE '2024-04-11', 'Ejemplar de gato andino captado por cámara trampa nocturna'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Leopardus jacobitus'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Ejemplar de gato andino%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Ladera Pedregosa Este'), id_especie, 'M', 7, DATE '2024-06-03', 'Taruca macho adulto avistado en roquedal altoandino'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Hippocamelus antisensis'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Taruca macho adulto%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Quebrada Cupitay'), id_especie, 'F', 4, DATE '2024-09-18', 'Taruca hembra en desplazamiento estacional'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Hippocamelus antisensis'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Taruca hembra en desplazamiento%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Quebrada Cupitay'), id_especie, 'M', 6, DATE '2025-05-09', 'Guanaco adulto monitoreado en franja de amortiguamiento'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Lama guanicoe'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Guanaco adulto monitoreado%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT 2, id_especie, 'M', 8, DATE '2025-07-22', 'Puma andino registrado mediante rastros y cámara trampa'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Puma concolor'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Puma andino registrado%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT 1, id_especie, 'F', 3, DATE '2026-01-19', 'Flamenco chileno registrado en bofedal altoandino'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Phoenicopterus chilensis'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Flamenco chileno registrado%');

INSERT INTO ANIMAL (id_hato, id_especie, sexo, edad_anios, fecha_registro, observaciones)
SELECT (SELECT MIN(id_hato) FROM HATO WHERE zona = 'Ladera Pedregosa Este'), id_especie, 'U', 1, DATE '2026-03-10', 'Lagartija endémica wari en pedregal soleado'
FROM ESPECIE e
WHERE e.nombre_cientifico = 'Liolaemus wari'
  AND NOT EXISTS (SELECT 1 FROM ANIMAL a WHERE a.observaciones LIKE 'Lagartija endémica wari%');

-- Actualización controlada sobre ANIMAL para evidenciar evento UPDATE en trigger
UPDATE ANIMAL
SET edad_anios = 4, observaciones = 'Estado saludable, control veterinario anual aprobado'
WHERE id_animal = 1 AND edad_anios = 3;

-- 5. Personal adicional y asignaciones (activa trg_ctrl_asignacion_personal)
INSERT INTO PERSONAL (nombre, apellido, cargo, especialidad)
SELECT 'Rosa', 'Huamán Quispe', 'Guardaparque Senior', 'Control y Vigilancia de Hatos'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM PERSONAL WHERE apellido = 'Huamán Quispe');

INSERT INTO PERSONAL (nombre, apellido, cargo, especialidad)
SELECT 'Jorge', 'Cárdenas Ayala', 'Guía Oficial de Turismo', 'Interpretación Ambiental Bilingüe'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM PERSONAL WHERE apellido = 'Cárdenas Ayala');

INSERT INTO PERSONAL (nombre, apellido, cargo, especialidad)
SELECT 'Elena', 'Vargas Soto', 'Especialista en Ecoturismo', 'Manejo de Visitantes y Rutas'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM PERSONAL WHERE apellido = 'Vargas Soto');

INSERT INTO PERSONAL (nombre, apellido, cargo, especialidad)
SELECT 'Marco', 'Palomino Roca', 'Médico Veterinario', 'Sanidad de Camélidos Sudamericanos'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM PERSONAL WHERE apellido = 'Palomino Roca');

INSERT INTO PERSONAL (nombre, apellido, cargo, especialidad)
SELECT 'Lucía', 'Rojas Gutiérrez', 'Guía Especializada', 'Ornitología Altoandina'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM PERSONAL WHERE apellido = 'Rojas Gutiérrez');

INSERT INTO ACTIVIDAD_PERSONAL (id_personal, id_actividad, rol, fecha_asignacion)
SELECT p.id_personal, a.id_actividad, 'Guía Principal de Ornitología', DATE '2023-03-15'
FROM PERSONAL p, ACTIVIDAD a
WHERE p.apellido = 'Rojas Gutiérrez' AND a.nombre = 'Observación de Aves Andinas'
  AND NOT EXISTS (SELECT 1 FROM ACTIVIDAD_PERSONAL ap WHERE ap.id_personal = p.id_personal AND ap.id_actividad = a.id_actividad);

INSERT INTO ACTIVIDAD_PERSONAL (id_personal, id_actividad, rol, fecha_asignacion)
SELECT p.id_personal, a.id_actividad, 'Guardaparque de Apoyo', DATE '2023-03-15'
FROM PERSONAL p, ACTIVIDAD a
WHERE p.apellido = 'Huamán Quispe' AND a.nombre = 'Observación de Aves Andinas'
  AND NOT EXISTS (SELECT 1 FROM ACTIVIDAD_PERSONAL ap WHERE ap.id_personal = p.id_personal AND ap.id_actividad = a.id_actividad);

INSERT INTO ACTIVIDAD_PERSONAL (id_personal, id_actividad, rol, fecha_asignacion)
SELECT p.id_personal, a.id_actividad, 'Guía Líder de Fotografía', DATE '2023-06-01'
FROM PERSONAL p, ACTIVIDAD a
WHERE p.apellido = 'Cárdenas Ayala' AND a.nombre = 'Fotografía de Naturaleza'
  AND NOT EXISTS (SELECT 1 FROM ACTIVIDAD_PERSONAL ap WHERE ap.id_personal = p.id_personal AND ap.id_actividad = a.id_actividad);

INSERT INTO ACTIVIDAD_PERSONAL (id_personal, id_actividad, rol, fecha_asignacion)
SELECT p.id_personal, a.id_actividad, 'Coordinadora de Ruta', DATE '2024-01-20'
FROM PERSONAL p, ACTIVIDAD a
WHERE p.apellido = 'Vargas Soto' AND a.nombre = 'Fotografía de Naturaleza'
  AND NOT EXISTS (SELECT 1 FROM ACTIVIDAD_PERSONAL ap WHERE ap.id_personal = p.id_personal AND ap.id_actividad = a.id_actividad);

INSERT INTO ACTIVIDAD_PERSONAL (id_personal, id_actividad, rol, fecha_asignacion)
SELECT p.id_personal, a.id_actividad, 'Supervisor Sanitario Chaccu', DATE '2024-05-10'
FROM PERSONAL p, ACTIVIDAD a
WHERE p.apellido = 'Palomino Roca' AND a.nombre = 'Chaccu Tradicional'
  AND NOT EXISTS (SELECT 1 FROM ACTIVIDAD_PERSONAL ap WHERE ap.id_personal = p.id_personal AND ap.id_actividad = a.id_actividad);

-- 6. Ajuste controlado de tarifas y cupos (activa trg_ctrl_tarifa_actividad y trg_ctrl_cupo_horario)
UPDATE ACTIVIDAD SET costo_soles = 55.00 WHERE nombre = 'Avistamiento de Vicuñas' AND costo_soles = 50.00;
UPDATE ACTIVIDAD SET costo_soles = 85.00 WHERE nombre = 'Chaccu Tradicional'      AND costo_soles = 80.00;
UPDATE ACTIVIDAD SET costo_soles = 65.00 WHERE nombre = 'Fotografía de Naturaleza' AND costo_soles = 60.00;

UPDATE HORARIO_ACTIVIDAD
SET cupo_maximo = 14
WHERE hora_inicio = '08:00'
  AND id_actividad = (SELECT MIN(id_actividad) FROM ACTIVIDAD WHERE nombre = 'Avistamiento de Vicuñas')
  AND cupo_maximo = 10;

UPDATE HORARIO_ACTIVIDAD
SET cupo_maximo = 12
WHERE hora_inicio = '11:00'
  AND id_actividad = (SELECT MIN(id_actividad) FROM ACTIVIDAD WHERE nombre = 'Chaccu Tradicional')
  AND cupo_maximo = 10;

-- 7. Turistas nacionales e internacionales adicionales
INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '45891234', 'Diego', 'Salazar Paredes', 31, 'Peruana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '45891234');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '72349811', 'Valeria', 'Paredes Luna', 26, 'Peruana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '72349811');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '09451823', 'Roberto', 'Gutiérrez Inca', 54, 'Peruana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '09451823');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '41239087', 'Camila', 'Ríos Mendoza', 22, 'Peruana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '41239087');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88012345', 'Claire', 'Dubois', 38, 'Francesa'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88012345');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88023456', 'Lukas', 'Weber', 45, 'Alemana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88023456');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88034567', 'Kenji', 'Takahashi', 51, 'Japonesa'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88034567');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88045678', 'Sofía', 'Maturana', 29, 'Chilena'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88045678');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88056789', 'Emily', 'Johnson', 33, 'Estadounidense'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88056789');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88067890', 'Mateo', 'Silva Costa', 40, 'Brasileña'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88067890');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '88078901', 'Javier', 'Navarro Ruiz', 61, 'Española'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '88078901');

INSERT INTO TURISTA (id_reserva, dni, nombre, apellido, edad, nacionalidad)
SELECT 1, '73918264', 'Milagros', 'Chávez Huamaní', 36, 'Peruana'
FROM dual WHERE NOT EXISTS (SELECT 1 FROM TURISTA WHERE dni = '73918264');

-- 8. Reservas históricas y actuales (2022 - 2026) con evolución creciente multi-anual
--    para soportar análisis de últimos 5 años y activar trg_ctrl_bitacora_reserva
DECLARE
    v_cnt NUMBER;
    PROCEDURE ins_rv (
        p_dni       VARCHAR2,
        p_act_nom   VARCHAR2,
        p_hora      VARCHAR2,
        p_fecha     DATE,
        p_personas  NUMBER,
        p_estado    VARCHAR2,
        p_motivo    VARCHAR2 DEFAULT NULL
    ) IS
        v_id_tur   NUMBER;
        v_id_hor   NUMBER;
        v_costo    NUMBER(10,2);
        v_id_rv    NUMBER;
        v_ya_hay   NUMBER;
    BEGIN
        SELECT id_turista INTO v_id_tur FROM TURISTA WHERE dni = p_dni AND ROWNUM = 1;
        SELECT h.id_horario, NVL(a.costo_soles, 50)
        INTO v_id_hor, v_costo
        FROM HORARIO_ACTIVIDAD h
        JOIN ACTIVIDAD a ON a.id_actividad = h.id_actividad
        WHERE a.nombre = p_act_nom AND h.hora_inicio = p_hora AND ROWNUM = 1;

        SELECT COUNT(*) INTO v_ya_hay
        FROM RESERVA_VISITA
        WHERE id_turista = v_id_tur AND id_horario = v_id_hor AND fecha_visita = TRUNC(p_fecha);

        IF v_ya_hay = 0 THEN
            INSERT INTO RESERVA_VISITA (
                id_reserva, id_turista, id_horario, fecha_visita,
                num_personas, monto_total, estado, fecha_creacion
            ) VALUES (
                1, v_id_tur, v_id_hor, TRUNC(p_fecha),
                p_personas, v_costo * p_personas, 'PENDIENTE',
                CAST(TRUNC(p_fecha) - 5 AS TIMESTAMP)
            ) RETURNING id_reserva_visita INTO v_id_rv;

            INSERT INTO AUDITORIA_RESERVA (id_reserva_visita, operacion, estado_anterior, estado_nuevo, fecha)
            VALUES (v_id_rv, 'CREAR', NULL, 'PENDIENTE', CAST(TRUNC(p_fecha) - 5 AS TIMESTAMP));

            IF p_estado = 'CONFIRMADA' THEN
                UPDATE RESERVA_VISITA
                SET estado = 'CONFIRMADA',
                    fecha_confirmacion = CAST(TRUNC(p_fecha) - 3 AS TIMESTAMP)
                WHERE id_reserva_visita = v_id_rv;

                INSERT INTO AUDITORIA_RESERVA (id_reserva_visita, operacion, estado_anterior, estado_nuevo, fecha)
                VALUES (v_id_rv, 'CONFIRMAR', 'PENDIENTE', 'CONFIRMADA', CAST(TRUNC(p_fecha) - 3 AS TIMESTAMP));
            ELSIF p_estado = 'CANCELADA' THEN
                UPDATE RESERVA_VISITA
                SET estado = 'CANCELADA',
                    fecha_cancelacion = CAST(TRUNC(p_fecha) - 2 AS TIMESTAMP),
                    motivo_cancelacion = NVL(p_motivo, 'Cambio de itinerario del visitante')
                WHERE id_reserva_visita = v_id_rv;

                INSERT INTO AUDITORIA_RESERVA (id_reserva_visita, operacion, estado_anterior, estado_nuevo, fecha)
                VALUES (v_id_rv, 'CANCELAR', 'PENDIENTE', 'CANCELADA', CAST(TRUNC(p_fecha) - 2 AS TIMESTAMP));
            END IF;
        END IF;
    EXCEPTION
        WHEN OTHERS THEN NULL;
    END ins_rv;
BEGIN
    SELECT COUNT(*) INTO v_cnt FROM RESERVA_VISITA;
    IF v_cnt < 15 THEN
        -- Año 2022 (línea base post-apertura)
        ins_rv('71234567', 'Avistamiento de Vicuñas',     '08:00', DATE '2022-06-18', 2, 'CONFIRMADA');
        ins_rv('87654321', 'Chaccu Tradicional',          '11:00', DATE '2022-06-24', 2, 'CONFIRMADA');
        ins_rv('76543210', 'Caminata Ecológica',          '08:00', DATE '2022-07-15', 3, 'CONFIRMADA');
        ins_rv('45891234', 'Observación de Aves Andinas', '08:00', DATE '2022-08-12', 2, 'CONFIRMADA');
        ins_rv('88012345', 'Fotografía de Naturaleza',    '14:00', DATE '2022-09-10', 2, 'CONFIRMADA');
        ins_rv('72349811', 'Caminata Ecológica',          '11:00', DATE '2022-10-05', 2, 'CANCELADA', 'Condiciones climáticas adversas');

        -- Año 2023 (crecimiento inicial)
        ins_rv('71234567', 'Avistamiento de Vicuñas',     '08:00', DATE '2023-05-12', 4, 'CONFIRMADA');
        ins_rv('88023456', 'Chaccu Tradicional',          '08:00', DATE '2023-06-24', 4, 'CONFIRMADA');
        ins_rv('09451823', 'Caminata Ecológica',          '08:00', DATE '2023-07-20', 4, 'CONFIRMADA');
        ins_rv('88034567', 'Observación de Aves Andinas', '08:00', DATE '2023-08-14', 3, 'CONFIRMADA');
        ins_rv('88056789', 'Fotografía de Naturaleza',    '11:00', DATE '2023-09-18', 3, 'CONFIRMADA');
        ins_rv('41239087', 'Avistamiento de Vicuñas',     '11:00', DATE '2023-10-22', 3, 'CONFIRMADA');
        ins_rv('88045678', 'Chaccu Tradicional',          '14:00', DATE '2023-11-08', 2, 'CANCELADA', 'Reprogramación de vuelo internacional');

        -- Año 2024 (consolidación ecoturística)
        ins_rv('87654321', 'Avistamiento de Vicuñas',     '08:00', DATE '2024-04-19', 5, 'CONFIRMADA');
        ins_rv('88012345', 'Chaccu Tradicional',          '08:00', DATE '2024-06-24', 5, 'CONFIRMADA');
        ins_rv('88023456', 'Fotografía de Naturaleza',    '08:00', DATE '2024-07-11', 4, 'CONFIRMADA');
        ins_rv('73918264', 'Observación de Aves Andinas', '11:00', DATE '2024-08-03', 4, 'CONFIRMADA');
        ins_rv('88067890', 'Caminata Ecológica',          '08:00', DATE '2024-08-25', 5, 'CONFIRMADA');
        ins_rv('88078901', 'Avistamiento de Vicuñas',     '11:00', DATE '2024-09-14', 4, 'CONFIRMADA');
        ins_rv('45891234', 'Chaccu Tradicional',          '11:00', DATE '2024-10-12', 3, 'CONFIRMADA');
        ins_rv('72349811', 'Fotografía de Naturaleza',    '14:00', DATE '2024-11-04', 2, 'CANCELADA', 'Mal de altura reportado previo al ingreso');

        -- Año 2025 (expansión sostenida)
        ins_rv('71234567', 'Chaccu Tradicional',          '08:00', DATE '2025-03-22', 6, 'CONFIRMADA');
        ins_rv('88034567', 'Fotografía de Naturaleza',    '08:00', DATE '2025-05-16', 5, 'CONFIRMADA');
        ins_rv('88056789', 'Avistamiento de Vicuñas',     '08:00', DATE '2025-06-21', 6, 'CONFIRMADA');
        ins_rv('88012345', 'Observación de Aves Andinas', '08:00', DATE '2025-07-19', 5, 'CONFIRMADA');
        ins_rv('09451823', 'Chaccu Tradicional',          '11:00', DATE '2025-08-09', 4, 'CONFIRMADA');
        ins_rv('88067890', 'Avistamiento de Vicuñas',     '11:00', DATE '2025-09-13', 5, 'CONFIRMADA');
        ins_rv('76543210', 'Caminata Ecológica',          '08:00', DATE '2025-10-18', 6, 'CONFIRMADA');
        ins_rv('88078901', 'Observación de Aves Andinas', '11:00', DATE '2025-11-15', 3, 'CONFIRMADA');
        ins_rv('41239087', 'Caminata Ecológica',          '14:00', DATE '2025-11-28', 3, 'CANCELADA', 'Cierre preventivo de carretera por lluvia');

        -- Año 2026 (récord histórico: supera marcas de los años previos)
        ins_rv('71234567', 'Avistamiento de Vicuñas',     '08:00', DATE '2026-02-14', 6, 'CONFIRMADA');
        ins_rv('88012345', 'Fotografía de Naturaleza',    '08:00', DATE '2026-03-20', 6, 'CONFIRMADA');
        ins_rv('88023456', 'Chaccu Tradicional',          '08:00', DATE '2026-05-09', 6, 'CONFIRMADA');
        ins_rv('87654321', 'Chaccu Tradicional',          '11:00', DATE '2026-06-24', 7, 'CONFIRMADA');
        ins_rv('88034567', 'Observación de Aves Andinas', '08:00', DATE '2026-07-12', 6, 'CONFIRMADA');
        ins_rv('88056789', 'Fotografía de Naturaleza',    '11:00', DATE '2026-08-08', 5, 'CONFIRMADA');
        ins_rv('73918264', 'Avistamiento de Vicuñas',     '08:00', DATE '2026-09-05', 7, 'CONFIRMADA');
        ins_rv('88067890', 'Caminata Ecológica',          '08:00', DATE '2026-09-26', 6, 'CONFIRMADA');
        ins_rv('88078901', 'Observación de Aves Andinas', '11:00', DATE '2026-10-17', 5, 'CONFIRMADA');
        ins_rv('45891234', 'Avistamiento de Vicuñas',     '11:00', DATE '2026-11-07', 5, 'CONFIRMADA');
        ins_rv('09451823', 'Caminata Ecológica',          '11:00', DATE '2026-11-14', 4, 'CONFIRMADA');
        ins_rv('88045678', 'Fotografía de Naturaleza',    '14:00', DATE '2026-11-21', 3, 'CANCELADA', 'Solicitud voluntaria de cancelación anticipada');
        ins_rv('72349811', 'Avistamiento de Vicuñas',     '08:00', DATE '2026-12-12', 4, 'CONFIRMADA');
        ins_rv('41239087', 'Chaccu Tradicional',          '11:00', DATE '2026-12-19', 5, 'PENDIENTE');
        ins_rv('88012345', 'Observación de Aves Andinas', '08:00', DATE '2026-12-20', 3, 'PENDIENTE');
    END IF;
END;
/

-- Sincronizar participación en TURISTA_ACTIVIDAD con las reservas creadas
MERGE INTO TURISTA_ACTIVIDAD ta
USING (
    SELECT rv.id_turista,
           h.id_actividad,
           TO_DATE(TO_CHAR(rv.fecha_visita, 'YYYY-MM-DD') || ' ' || h.hora_inicio, 'YYYY-MM-DD HH24:MI') AS fecha_part,
           LOWER(rv.estado) AS est_part
    FROM RESERVA_VISITA rv
    JOIN HORARIO_ACTIVIDAD h ON h.id_horario = rv.id_horario
) s
ON (ta.id_turista = s.id_turista AND ta.id_actividad = s.id_actividad AND ta.fecha_participacion = s.fecha_part)
WHEN MATCHED THEN UPDATE SET ta.estado = s.est_part
WHEN NOT MATCHED THEN INSERT (id_turista, id_actividad, fecha_participacion, estado)
     VALUES (s.id_turista, s.id_actividad, s.fecha_part, s.est_part);

COMMIT;

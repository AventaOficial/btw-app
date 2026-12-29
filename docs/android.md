# Android (Capacitor 7)
Requiere Node 20+, Android Studio y JDK 21. Se trabaja en una rama para no tocar la web.

```bash
git checkout -b android
npm install @capacitor/core@7 @capacitor/android@7
npm install -D @capacitor/cli@7
npm run build            # sin BASE_PATH: rutas desde /
npx cap add android
npx cap sync android
npx cap open android     # Run en el Fold 6 con depuración USB
git add -A && git commit -m "android: base Capacitor"
```
Tras cada cambio web: `npm run build && npx cap sync android`.

- No subas keystores ni contraseñas de firma.
- El WebView no comparte datos con Chrome: la app Android empieza vacía.

## Pendiente: notificaciones con la app cerrada (Plus)
No están implementadas. Falta:
1. Instalar `@capacitor/local-notifications@7` y ejecutar `npx cap sync android`.
2. Pedir permiso de notificaciones (obligatorio desde Android 13).
3. En `Timer.tsx`: programar el aviso a la hora final y cancelarlo o moverlo al saltar o cerrar.
4. En `Agenda.tsx`: programar al guardar, reprogramar al mover y cancelar al completar.
5. Decidir sobre alarmas exactas (`SCHEDULE_EXACT_ALARM`): sin ellas Android puede retrasar el aviso.
6. Probar en el Fold con pantalla apagada, app cerrada y ahorro de batería.

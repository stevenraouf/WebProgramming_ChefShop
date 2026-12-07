import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { inject, mergeApplicationConfig, provideEnvironmentInitializer } from '@angular/core';
import { Router } from '@angular/router';
import { startMonitoring } from './app/monitoring/performance';

bootstrapApplication(
  App,
  mergeApplicationConfig(appConfig, {
    providers: [provideEnvironmentInitializer(() => startMonitoring(inject(Router)))],
  }),
).catch((err) => console.error(err));

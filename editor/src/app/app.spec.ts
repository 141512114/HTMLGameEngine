import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('shows the editor title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const heading = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(heading?.textContent?.trim()).toBe('Spielbaukasten');
  });
});

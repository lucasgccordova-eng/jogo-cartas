import { expect, test } from 'vitest';
import { render } from '@testing-library/react';
import Icone from '../../src/components/Icone';

test('Icone é um SVG decorativo: escondido do leitor de tela e fora do Tab', () => {
  const { container } = render(<Icone nome="pausar" />);
  const svg = container.querySelector('svg')!;
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  expect(svg).toHaveAttribute('focusable', 'false');
  expect(svg.querySelector('path')).not.toBeNull();
});

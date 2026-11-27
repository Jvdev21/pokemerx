import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, expect, test } from 'vitest';
import { Button } from '@/components/ui/button';

test('renderiza e executa a ação do botão', async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Tentar novamente</Button>);

  await userEvent.click(
    screen.getByRole('button', { name: 'Tentar novamente' }),
  );

  expect(onClick).toHaveBeenCalledOnce();
});

<script module>
import {
  inject,
  signal
} from '@nano_kit/store'

function Water$() {
  return signal('Water')
}

export function Stores$() {
  return [inject(Water$)]
}
</script>

<p>Pond</p>

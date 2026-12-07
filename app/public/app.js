const form = document.querySelector('#form');
const titleInput = document.querySelector('#titulo');
const status = document.querySelector('#status');
const list = document.querySelector('#tarefas');

async function request(path = '', options = {}) {
  const response = await fetch(`/api/tarefas${path}`, options);
  if (response.status === 204) return;
  const body = await response.json();
  if (!response.ok) throw new Error(body.erro);
  return body;
}

function send(method, data) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
}

function message(text, error = false) {
  status.textContent = text;
  status.classList.toggle('error', error);
}

function addRow(task) {
  const row = document.createElement('li');
  const label = document.createElement('label');
  const checkbox = document.createElement('input');
  const title = document.createElement('span');
  const remove = document.createElement('button');

  checkbox.type = 'checkbox';
  checkbox.checked = task.concluida;
  checkbox.addEventListener('change', async () => {
    checkbox.disabled = true;
    try {
      await request(`/${task.id}`, send('PATCH', { concluida: checkbox.checked }));
      message(checkbox.checked ? 'Tarefa concluída.' : 'Tarefa reaberta.');
    } catch (error) {
      checkbox.checked = !checkbox.checked;
      message(error.message || 'Não foi possível atualizar a tarefa.', true);
    } finally {
      checkbox.disabled = false;
    }
  });

  title.textContent = task.titulo;
  label.append(checkbox, title);
  remove.className = 'remove';
  remove.textContent = 'Excluir';
  remove.setAttribute('aria-label', `Excluir: ${task.titulo}`);
  remove.addEventListener('click', async () => {
    remove.disabled = true;
    try {
      await request(`/${task.id}`, { method: 'DELETE' });
      row.remove();
      message(list.children.length ? 'Tarefa excluída.' : 'Nenhuma tarefa cadastrada.');
    } catch (error) {
      message(error.message || 'Não foi possível excluir a tarefa.', true);
      remove.disabled = false;
    }
  });
  row.append(label, remove);
  list.append(row);
  return row;
}

const submit = form.querySelector('button');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submit.disabled = true;
  try {
    const task = await request('', send('POST', { titulo: titleInput.value }));
    list.prepend(addRow(task));
    form.reset();
    titleInput.focus();
    message('Tarefa adicionada.');
  } catch (error) {
    message(error.message || 'Não foi possível adicionar a tarefa.', true);
  } finally {
    submit.disabled = false;
  }
});

async function start() {
  submit.disabled = true;
  message('Carregando tarefas…');
  try {
    const tasks = await request();
    tasks.forEach(addRow);
    message(tasks.length ? '' : 'Nenhuma tarefa cadastrada.');
  } catch {
    message('Não foi possível carregar as tarefas. Atualize a página para tentar novamente.', true);
  } finally {
    submit.disabled = false;
  }
}

start();

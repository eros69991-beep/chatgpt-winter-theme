// 启动一个程序，并让它自己对自己的权限负责。
// 不这样做的话，后台程序启动的 ChatGPT 用麦克风、录屏时，系统会把账算到后台程序头上，可能直接拒绝。
// 用法：own <程序> [参数...]。它会直接变成那个程序，打开着的管道原样留给它
#include <dlfcn.h>
#include <spawn.h>
#include <stdio.h>
#include <string.h>

extern char **environ;

int main(int argc, char **argv) {
  if (argc < 2) return 64;
  posix_spawnattr_t attr;
  posix_spawnattr_init(&attr);
  posix_spawnattr_setflags(&attr, POSIX_SPAWN_SETEXEC);
  int (*disclaim)(posix_spawnattr_t *, int) = dlsym(RTLD_DEFAULT, "responsibility_spawnattrs_setdisclaim");
  if (disclaim) disclaim(&attr, 1);
  pid_t pid;
  int error = posix_spawn(&pid, argv[1], NULL, &attr, argv + 1, environ);
  fprintf(stderr, "启动不了 %s：%s\n", argv[1], strerror(error));
  return 71;
}

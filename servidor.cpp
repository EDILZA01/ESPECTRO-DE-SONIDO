#include <cstdio>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
#include <winsock2.h>
#include <ws2tcpip.h>

#pragma comment(lib, "ws2_32.lib")

// Function to list files in ./musica/
std::string get_music_list_json() {
  std::string json = "[";
  std::string path = "e:\\Computacion Grafica\\ESPECTRO\\musica\\*";

  std::ofstream log("server_log.txt", std::ios::app);
  log << "Scanning path: " << path << std::endl;

  WIN32_FIND_DATA data;
  HANDLE hFind = FindFirstFile(path.c_str(), &data);

  if (hFind != INVALID_HANDLE_VALUE) {
    bool first = true;
    do {
      log << "Found: " << data.cFileName << " (Attr: " << data.dwFileAttributes
          << ")" << std::endl;
      if (!(data.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY)) {
        std::string filename = data.cFileName;
        if (filename.find(".mp3") != std::string::npos) {
          if (!first)
            json += ",";
          json += "\"" + filename + "\"";
          first = false;
        }
      }
    } while (FindNextFile(hFind, &data));
    FindClose(hFind);
  } else {
    log << "FindFirstFile failed. Error: " << GetLastError() << std::endl;
  }
  log.close();

  json += "]";
  return json;
}

void handle_client(SOCKET client_socket) {
  char buffer[4096];
  int bytes_received = recv(client_socket, buffer, 4096, 0);
  if (bytes_received <= 0) {
    closesocket(client_socket);
    return;
  }

  std::string request(buffer, bytes_received);
  std::istringstream iss(request);
  std::string method, path, version;
  iss >> method >> path >> version;

  if (path.empty() || path == "/")
    path = "/index.html";

  // API Endpoint for Music
  if (path == "/api/music") {
    std::string json = get_music_list_json();
    std::string response =
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n" + json;
    send(client_socket, response.c_str(), response.size(), 0);
    closesocket(client_socket);
    return;
  }

  // Basic security
  if (path.find("..") != std::string::npos) {
    path = "/index.html";
  }

  std::string file_path = "." + path;
  // URL decoding for file paths (simple version for spaces)
  std::string decoded_path;
  for (size_t i = 0; i < file_path.length(); ++i) {
    if (file_path[i] == '%' && i + 2 < file_path.length()) {
      std::string hex = file_path.substr(i + 1, 2);
      char c = (char)strtol(hex.c_str(), nullptr, 16);
      decoded_path += c;
      i += 2;
    } else {
      decoded_path += file_path[i];
    }
  }
  file_path = decoded_path;

  std::ifstream file(file_path, std::ios::binary);

  if (file) {
    std::string content_type = "text/plain";
    if (path.find(".html") != std::string::npos)
      content_type = "text/html";
    else if (path.find(".css") != std::string::npos)
      content_type = "text/css";
    else if (path.find(".js") != std::string::npos)
      content_type = "text/javascript";
    else if (path.find(".mp3") != std::string::npos)
      content_type = "audio/mpeg";
    else if (path.find(".png") != std::string::npos)
      content_type = "image/png";

    std::string response_header =
        "HTTP/1.1 200 OK\r\nContent-Type: " + content_type + "\r\n\r\n";
    send(client_socket, response_header.c_str(), response_header.size(), 0);

    char file_buffer[4096];
    while (file.read(file_buffer, sizeof(file_buffer)) || file.gcount() > 0) {
      send(client_socket, file_buffer, file.gcount(), 0);
    }
  } else {
    std::string not_found =
        "HTTP/1.1 404 Not Found\r\n\r\n<h1>404 Not Found</h1>";
    send(client_socket, not_found.c_str(), not_found.size(), 0);
  }

  closesocket(client_socket);
}

int main() {
  WSADATA wsaData;
  if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
    std::cerr << "WSAStartup failed.\n";
    return 1;
  }

  SOCKET server_socket = socket(AF_INET, SOCK_STREAM, 0);
  if (server_socket == INVALID_SOCKET) {
    std::cerr << "Socket creation failed.\n";
    WSACleanup();
    return 1;
  }

  sockaddr_in server_addr;
  server_addr.sin_family = AF_INET;
  server_addr.sin_addr.s_addr = INADDR_ANY;
  server_addr.sin_port = htons(8080);

  // Allow address reuse
  char reuse = 1;
  setsockopt(server_socket, SOL_SOCKET, SO_REUSEADDR, &reuse, sizeof(reuse));

  if (bind(server_socket, (sockaddr *)&server_addr, sizeof(server_addr)) ==
      SOCKET_ERROR) {
    std::cerr << "Bind failed. Port 8080 might be in use.\n";
    closesocket(server_socket);
    WSACleanup();
    return 1;
  }

  if (listen(server_socket, SOMAXCONN) == SOCKET_ERROR) {
    std::cerr << "Listen failed.\n";
    closesocket(server_socket);
    WSACleanup();
    return 1;
  }

  std::cout << "Servidor C++ iniciado en http://localhost:8080\n";

  while (true) {
    SOCKET client_socket = accept(server_socket, nullptr, nullptr);
    if (client_socket == INVALID_SOCKET) {
      std::cerr << "Accept failed.\n";
      continue;
    }
    std::thread(handle_client, client_socket).detach();
  }

  closesocket(server_socket);
  WSACleanup();
  return 0;
}

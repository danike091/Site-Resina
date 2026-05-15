import urllib.request, json, sys

project_id = "64e6d912-acd6-4916-8008-9dfb65f89d3d"
key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmZ2h0cml4Y2t5a3Z3d2J2cmVsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjEzMTcwNiwiZXhwIjoyMDkxNzA3NzA2fQ.Sqfn39xj6-NpBNkLHwPBDqmqTsNaV3FhNf6KsR1sRD0"

url = "https://lasy-cloud-api.lasy.com.br/api/projects/" + project_id + "/execute-sql"

queries = [
    ("QUERY 1 - vendas", "SELECT id, empresa, vendedor, data_emissao, cliente_novo FROM vendas ORDER BY data_emissao;"),
    ("QUERY 2 - clientes", "SELECT id, nome_empresa, vendedor_responsavel, data_criacao, cliente_novo FROM clientes ORDER BY data_criacao;"),
]

for label, sql in queries:
    print("\n=== " + label + " ===")
    payload = json.dumps({"sql": sql}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + key},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            result = resp.read().decode("utf-8")
            parsed = json.loads(result)
            print(json.dumps(parsed, indent=2, ensure_ascii=False))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        print("HTTP Error " + str(e.code) + ": " + body[:3000])
    except Exception as e:
        print("ERROR: " + str(e))

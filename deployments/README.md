# Deployments

`prefect.yaml` registers exactly two deployments:

- `input-file-etl/file-to-database`
- `database-to-csv/database-to-csv`

Both use `pydata-process-pool`, send lifecycle notifications, and have no
`pydata` tag. Run names use one persistent daily sequence such as
`20260725-1`, `20260725-2`.

"""Pruebas de la muestra pública. Se pueden ejecutar sin la API."""
import unittest

if __package__ and __package__.startswith("backend."):
    from backend.ejemplos.contraste import casos, contrastar
else:
    from ejemplos.contraste import casos, contrastar


class ContrasteTest(unittest.TestCase):
    def test_muestra(self):
        self.assertEqual(list(casos()), [
            ("R01", "Pendiente por discrepancia"),
            ("R02", "Falta evidencia"),
            ("R03", "Retirada confirmada en la muestra"),
        ])

    def test_una_coincidencia_parcial_no_confirma_la_retirada(self):
        fila = dict(cuenta="a", recurso="b", accion="lectura", estado="retirado")
        for campo in ("cuenta", "recurso", "accion"):
            with self.subTest(campo=campo):
                otra = {**fila, campo: "otro"}
                self.assertEqual(contrastar(fila, [otra]), "Falta evidencia")

    def test_dos_registros_contradictorios_mantienen_el_caso_pendiente(self):
        fila = dict(cuenta="a", recurso="b", accion="lectura", estado="retirado")
        vigente = dict(fila, estado="vigente")
        self.assertEqual(contrastar(fila, [vigente, fila]), "Pendiente por discrepancia")
